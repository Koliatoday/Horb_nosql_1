// Use spotify database
use("spotify");

// 1. Drop collection if exists
if (db.tracks.exists()) {
    db.tracks.drop();
}

// 2–6. Aggregation pipeline
db.tracks_raw.aggregate([
    {
        // 2. Projection of required fields
        $project: {
            track_id: 1,
            track_name: 1,
            album_name: 1,
            explicit: 1,
            popularity: 1,
            duration_ms: 1,
            track_genre: 1,
            artists_raw: "$artists",

            // Keep audio features for transformation
            danceability: 1,
            energy: 1,
            loudness: 1,
            speechiness: 1,
            acousticness: 1,
            instrumentalness: 1,
            liveness: 1,
            valence: 1,
            tempo: 1,
            key: 1,
            mode: 1,
            time_signature: 1
        }
    },
    {
        // 3. Transform artists string into the array
        $addFields: {
            artists: {
                $map: {
                    input: { $split: ["$artists_raw", ";"] },
                    as: "artist",
                    in: { $trim: { input: "$$artist" } }
                }
            }
        }
    },
    {
        // 4. Create audio_features, duration_sec, popularity_tier fields
        $addFields: {
            audio_features: {
                danceability: "$danceability",
                energy: "$energy",
                loudness: "$loudness",
                speechiness: "$speechiness",
                acousticness: "$acousticness",
                instrumentalness: "$instrumentalness",
                liveness: "$liveness",
                valence: "$valence",
                tempo: "$tempo",
                key: "$key",
                mode: "$mode",
                time_signature: "$time_signature"
            },

            duration_sec: {
                $round: [
                    { $divide: ["$duration_ms", 1000] },
                    1
                ]
            },

            popularity_tier: {
                $switch: {
                    branches: [
                        { case: { $gte: ["$popularity", 70] }, then: "high" },
                        {
                            case: {
                                $and: [
                                    { $gte: ["$popularity", 40] },
                                    { $lt: ["$popularity", 70] }
                                ]
                            },
                            then: "medium"
                        }
                    ],
                    default: "low"
                }
            }
        }
    },
    {
        // 5. Remove unnecessary fields
        $project: {
            danceability: 0,
            energy: 0,
            loudness: 0,
            speechiness: 0,
            acousticness: 0,
            instrumentalness: 0,
            liveness: 0,
            valence: 0,
            tempo: 0,
            key: 0,
            mode: 0,
            time_signature: 0,
            artists_raw: 0
        }
    },
    {
        // 6. Save documents to the tracks collection
        $merge: {
            into: "tracks",
            whenMatched: "replace",
            whenNotMatched: "insert"
        }
    }
]);


// 7.  Results display
print("Documents count in tracks:", db.tracks.countDocuments());
print("Sample document:");
printjson(db.tracks.findOne());
