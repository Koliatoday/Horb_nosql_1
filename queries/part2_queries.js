use("spotify");

// 1. Dance tracks
dance_tracks = db.tracks.find(
{
    "audio_features.danceability": { $gt: 0.7 },
    "audio_features.energy": { $gt: 0.7 },
    duration_ms: { $gte: 180000, $lte: 300000 }
},
{
    track_name: 1,
    artists: 1,
    duration_ms: 1,
    "audio_features.danceability": 1,
    "audio_features.energy": 1
}).limit(20);

print("============== Dance tracks ==============");
printjson(dance_tracks);


// 2. Popular artists
popular_artists = db.tracks.aggregate([
    { $unwind: "$artists" },

    {
        $group: {
            _id: "$artists",
            track_count: { $sum: 1 },
            min_popularity: { $min: "$popularity" },
            avg_popularity: { $avg: "$popularity" }
        }
    },

    {
        $match: {
            track_count: { $gte: 3 },
            min_popularity: { $gte: 60 }
        }
    },

    {
        $project: {
            _id: 0,
            artist: "$_id",
            track_count: 1,
            min_popularity: 1,
            avg_popularity: { $round: ["$avg_popularity", 1] }
        }
    },

    { $sort: { avg_popularity: -1 } },
    { $limit: 20 }
]);
print("\n\n============== Popular artists ==============");
printjson(popular_artists);


// 3. Unusual tracks
unusual_tracks = db.tracks.aggregate([
    {
        $group: {
            _id: "$track_genre",
            avg_tempo: { $avg: "$audio_features.tempo" },
            std_tempo: { $stdDevPop: "$audio_features.tempo" },
            tracks: {
                $push: {
                    _id: "$_id",
                    track_name: "$track_name",
                    popularity: "$popularity",
                    artists: "$artists",
                    tempo: "$audio_features.tempo"
                }
            }
        }
    },

    {
        $addFields: {
            outlier_threshold: {
                $add: [
                    "$avg_tempo",
                    { $multiply: [2, "$std_tempo"] }
                ]
            }
        }
    },

    {
        $addFields: {
            outlier_tracks: {
                $filter: {
                    input: "$tracks",
                    as: "track",
                    cond: {
                        $gt: ["$$track.tempo", "$outlier_threshold"]
                    }
                }
            }
        }
    },

    {
        $project: {
            _id: 0,
            genre: "$_id",
            avg_tempo: { $round: ["$avg_tempo", 1] },
            outlier_threshold: { $round: ["$outlier_threshold", 1] },
            outlier_tracks: {
                $map: {
                    input: "$outlier_tracks",
                    as: "t",
                    in: {
                        _id: "$$t._id",
                        track_name: "$$t.track_name",
                        popularity: "$$t.popularity",
                        artists: "$$t.artists",
                        audio_features: {
                            tempo: "$$t.tempo"
                        }
                    }
                }
            }
        }
    }
]);

print("\n\n ============== Unusual tracks ==============");
printjson(unusual_tracks);


// 4. Background tracks
background_tracks = db.tracks.find(
{
    "audio_features.loudness": { $lt: -10 },
    "audio_features.speechiness": { $lt: 0.1 },
    "audio_features.instrumentalness": { $gt: 0.5 },
    explicit: false
},
{
    track_name: 1,
    artists: 1,
    track_genre: 1,
    "audio_features.loudness": 1,
    "audio_features.instrumentalness": 1
}).limit(20);

print("\n\n ============== Background tracks ==============");
printjson(background_tracks);
