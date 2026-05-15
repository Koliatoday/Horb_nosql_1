use("spotify");

// 1. Query with and without index
print("============== Query without index ==============");
ret = db.tracks.find({
  track_genre: "pop",
  "audio_features.danceability": { $gte: 0.7 }
}).sort({ popularity: -1 }).explain("executionStats");


 print("\nExplain(executionStats):\n", ret)

print("\n\n============== Query with index ==============");

db.tracks.createIndex({
    track_genre: 1,
    "audio_features.danceability": 1,
    popularity: -1
});

ret = db.tracks.find({
    track_genre: "pop",
    "audio_features.danceability": { $gte: 0.7 }
}).sort({ popularity: -1 }).explain("executionStats");

 print("\nExplain(executionStats):\n", ret)


// 2. Create index for predefined fields
db.tracks.createIndex({
    "audio_features.instrumentalness": 1,
    "audio_features.speechiness": 1,
    explicit: 1
});

ret = db.tracks.find({
    "audio_features.instrumentalness": { $gt: 0.5 },
    "audio_features.speechiness": { $lt: 0.1 },
    explicit: false
}).explain("executionStats");

print("\n\n============== Index for predefined fields ==============");
print("\nExplain(executionStats):\n", ret)


// 3. Check the query for covering
ret = db.tracks.find({
    track_genre: "pop",
    popularity: { $gte: 70 }
}).explain("executionStats");

print("\n\n============== Check the query for covering ==============");
print("\nExplain(executionStats):\n", ret)
